/**
 * Flashcard — 3D flip card using Framer Motion rotateY.
 *
 * Front: English word + TTS button.
 * Back:  Hebrew translation + "Forgot" / "Knew it" buttons.
 *
 * The card is controlled externally — the parent decides when to
 * move to the next card. This component only handles flip state.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTTS } from '@/hooks/useTTS';
import type { LearnedWord } from '@/types/database';

// ─── Props ───────────────────────────────────────────────────────

interface FlashcardProps {
  word: LearnedWord;
  /** Called when the user taps "Knew it" or "Forgot". */
  onAnswer: (isCorrect: boolean) => void;
  /** Card index for AnimatePresence keying. */
  index: number;
}

// ─── Component ───────────────────────────────────────────────────

export function Flashcard({ word, onAnswer, index }: FlashcardProps) {
  const { t } = useTranslation();
  const { speak, isPlaying } = useTTS();
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    if (!isFlipped) setIsFlipped(true);
  };

  const handleAnswer = (correct: boolean) => {
    onAnswer(correct);
    // Parent will swap the word prop → AnimatePresence exits this card
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`card-${index}`}
        initial={{ opacity: 0, x: 80 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -80 }}
        transition={{ duration: 0.3 }}
        className="w-full flex flex-col items-center"
      >
        {/* ── 3D perspective wrapper ── */}
        <div
          className="w-full max-w-xs cursor-pointer"
          style={{ perspective: 800 }}
          onClick={handleFlip}
        >
          <motion.div
            className="relative w-full"
            style={{ transformStyle: 'preserve-3d' }}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
          >
            {/* ── FRONT (English) ── */}
            <div
              className="w-full rounded-xl bg-surface border border-border p-8 flex flex-col items-center gap-4"
              style={{
                backfaceVisibility: 'hidden',
                boxShadow: 'var(--shadow-lg)',
                minHeight: 220,
              }}
            >
              <span className="text-sm font-medium text-text-secondary">
                {t('vault.tapToFlip')}
              </span>
              <span className="text-3xl font-bold font-display text-primary">
                {word.word_en}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  speak(word.word_en);
                }}
                className="mt-2 p-2 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-text-on-primary transition-colors"
                aria-label="Listen"
              >
                <Volume2 size={22} className={isPlaying ? 'animate-pulse' : ''} />
              </button>
            </div>

            {/* ── BACK (Hebrew) ── */}
            <div
              className="absolute inset-0 w-full rounded-xl bg-surface border border-border p-8 flex flex-col items-center justify-center gap-4"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                boxShadow: 'var(--shadow-lg)',
                minHeight: 220,
              }}
            >
              <span className="text-3xl font-bold font-display text-secondary">
                {word.word_he}
              </span>
              <span className="text-lg text-text-secondary">{word.word_en}</span>
            </div>
          </motion.div>
        </div>

        {/* ── Answer buttons (appear after flip) ── */}
        {isFlipped && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.25 }}
            className="flex gap-4 mt-6 w-full max-w-xs"
          >
            <button
              onClick={() => handleAnswer(false)}
              className="flex-1 py-3 rounded-xl bg-error/10 text-error font-semibold text-base hover:bg-error/20 transition-colors border border-error/30"
            >
              🔴 {t('vault.forgot')}
            </button>
            <button
              onClick={() => handleAnswer(true)}
              className="flex-1 py-3 rounded-xl bg-success/10 text-success font-semibold text-base hover:bg-success/20 transition-colors border border-success/30"
            >
              🟢 {t('vault.knewIt')}
            </button>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
