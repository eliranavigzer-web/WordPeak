/**
 * MatchingView — a card-matching game where the user pairs
 * English words with their Hebrew translations.
 *
 * Tap an English word, then tap the matching Hebrew word.
 * Correct → cards glow and fade out. Wrong → shake animation.
 */

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useUIStore } from '@/stores/uiStore';
import { useLessonStore } from '@/stores/lessonStore';
import { useTTS } from '@/hooks/useTTS';
import { Sparkles, Trophy, Volume2, Rabbit, Turtle } from 'lucide-react';
import type { MatchingPair } from '@/features/learning/hooks/useGenerateContent';

// ─── Props ────────────────────────────────────────────────────────

interface MatchingViewProps {
  pairs: MatchingPair[];
  onComplete: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────

/** Fisher-Yates shuffle (returns new array). */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type CardSide = 'en' | 'he';

interface GameCard {
  id: string;
  text: string;
  side: CardSide;
  pairKey: string; // e.g. "en:word" maps to "he:translation" via matching pair index
}

// ─── Component ────────────────────────────────────────────────────

export function MatchingView({ pairs, onComplete }: MatchingViewProps) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';
  const addToast = useUIStore((s) => s.addToast);
  const { matchingProgress, addMatchingPair } = useLessonStore();
  const tts = useTTS();

  // Build shuffled card lists
  const { enCards, heCards } = useMemo(() => {
    const en: GameCard[] = pairs.map((p, idx) => ({
      id: `en-${idx}`,
      text: p.en,
      side: 'en' as const,
      pairKey: String(idx),
    }));
    const he: GameCard[] = pairs.map((p, idx) => ({
      id: `he-${idx}`,
      text: p.he,
      side: 'he' as const,
      pairKey: String(idx),
    }));
    return { enCards: shuffle(en), heCards: shuffle(he) };
  }, [pairs]);

  // ── Selection state ──────────────────────────────
  const [selectedEn, setSelectedEn] = useState<GameCard | null>(null);
  const [selectedHe, setSelectedHe] = useState<GameCard | null>(null);
  const [wrongPair, setWrongPair] = useState<string[] | null>(null);

  const matchedPairKeys = new Set(matchingProgress);
  const allMatched = matchedPairKeys.size >= pairs.length;

  // ── Check for match when both sides are selected ─
  useEffect(() => {
    if (!selectedEn || !selectedHe) return;

    const timer = setTimeout(() => {
      if (selectedEn.pairKey === selectedHe.pairKey) {
        // Correct match
        addMatchingPair(selectedEn.pairKey);
        addToast(
          isHebrew ? 'התאמה מושלמת! ⭐' : 'Perfect match! ⭐',
          'success',
          2000
        );
      } else {
        // Wrong match — trigger shake
        setWrongPair([selectedEn.id, selectedHe.id]);
        setTimeout(() => setWrongPair(null), 500);
      }
      setSelectedEn(null);
      setSelectedHe(null);
    }, 350);

    return () => clearTimeout(timer);
  }, [selectedEn, selectedHe, addMatchingPair, addToast, isHebrew]);

  // ── Handle card click ────────────────────────────
  const handleCardClick = useCallback(
    (card: GameCard) => {
      // Already matched
      if (matchedPairKeys.has(card.pairKey)) return;

      if (card.side === 'en') {
        setSelectedEn((prev) => (prev?.id === card.id ? null : card));
      } else {
        setSelectedHe((prev) => (prev?.id === card.id ? null : card));
      }
    },
    [matchedPairKeys]
  );

  // ── Render a single card ─────────────────────────
  function renderCard(card: GameCard) {
    const isMatched = matchedPairKeys.has(card.pairKey);
    const isSelected =
      (card.side === 'en' && selectedEn?.id === card.id) ||
      (card.side === 'he' && selectedHe?.id === card.id);
    const isWrong = wrongPair?.includes(card.id) ?? false;

    return (
      <motion.button
        key={card.id}
        onClick={() => handleCardClick(card)}
        disabled={isMatched}
        animate={
          isWrong
            ? { x: [0, -6, 6, -6, 6, 0] }
            : isMatched
              ? { scale: [1, 1.05, 1], opacity: 0.5 }
              : {}
        }
        transition={isWrong ? { duration: 0.4 } : { duration: 0.3 }}
        className={[
          'px-3 py-2.5 rounded-lg border text-sm font-medium transition-all duration-200',
          'min-h-[44px] flex items-center justify-center',
          isMatched
            ? 'border-green-400/50 bg-green-500/10 text-green-600 cursor-default'
            : isSelected
              ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30'
              : 'border-border bg-surface text-text-base hover:border-primary/40 cursor-pointer',
        ].join(' ')}
        dir={card.side === 'he' ? 'rtl' : 'ltr'}
        lang={card.side === 'he' ? 'he' : 'en'}
      >
        {isMatched && <Sparkles size={14} className="me-1.5 text-green-500" />}
        <span className="flex-1 text-center">{card.text}</span>
        {card.side === 'en' && !isMatched && tts.supported && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              tts.speak(card.text);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.stopPropagation();
                tts.speak(card.text);
              }
            }}
            className="shrink-0 p-0.5 rounded text-text-secondary hover:text-primary transition-colors"
            aria-label={`Listen to "${card.text}"`}
          >
            <Volume2 size={14} />
          </span>
        )}
      </motion.button>
    );
  }

  // ── All matched → completion ─────────────────────
  if (allMatched) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <Trophy size={48} className="text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-text-base mb-2">
          {t('activity.matchDone')}
        </h2>
        <p className="text-sm text-text-secondary mb-6">
          {t('activity.matchAllPaired')}
        </p>
        <Button variant="primary" size="lg" onClick={onComplete}>
          {t('activity.continue')}
        </Button>
      </motion.div>
    );
  }

  // ── Main game grid ───────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col gap-5"
    >
      {/* Header */}
      <div className="text-center">
        <h2 className="text-lg font-bold font-display text-text-base mb-1">
          {t('activity.matchTitle')}
        </h2>
        <p className="text-xs text-text-secondary">
          {t('activity.matchInstructions')}
        </p>
      </div>

      {/* Progress + Speed toggle */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          {matchedPairKeys.size}/{pairs.length} {t('activity.matched')}
        </span>

        {tts.supported && (
          <button
            onClick={tts.toggleSpeed}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-surface hover:bg-surface-hover transition-colors text-xs font-medium"
            aria-label={`Speed: ${tts.speed}x`}
          >
            {tts.speed === 1.0
              ? <Rabbit size={14} className="text-text-secondary" />
              : <Turtle size={14} className="text-primary" />}
            <span>{tts.speed}x</span>
          </button>
        )}
      </div>

      {/* Two-column layout: English | Hebrew */}
      <Card padding="lg">
        <div className="grid grid-cols-2 gap-3">
          {/* English column */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary text-center mb-1 uppercase tracking-wide">
              English
            </span>
            <AnimatePresence>
              {enCards.map((card) => renderCard(card))}
            </AnimatePresence>
          </div>

          {/* Hebrew column */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary text-center mb-1" dir="rtl">
              עברית
            </span>
            <AnimatePresence>
              {heCards.map((card) => renderCard(card))}
            </AnimatePresence>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
