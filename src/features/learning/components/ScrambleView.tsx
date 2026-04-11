/**
 * ScrambleView — sentence reconstruction game.
 *
 * Displays the words of a sentence as shuffled chips.
 * Users tap chips in order to reconstruct the original sentence.
 * After solving all sentences, shows completion and calls `onComplete`.
 */

import { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useUIStore } from '@/stores/uiStore';
import { useLessonStore } from '@/stores/lessonStore';
import { useTTS } from '@/hooks/useTTS';
import { ArrowLeft, ArrowRight, Trophy, Volume2, RotateCcw, Sparkles } from 'lucide-react';

// ─── Props ────────────────────────────────────────────────────────

interface ScrambleViewProps {
  sentences: string[];
  onComplete: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────

/** Fisher-Yates shuffle */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Component ────────────────────────────────────────────────────

export function ScrambleView({ sentences, onComplete }: ScrambleViewProps) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';
  const addToast = useUIStore((s) => s.addToast);
  const { scrambleSolved, markScrambleSolved } = useLessonStore();
  const tts = useTTS();

  const [currentIndex, setCurrentIndex] = useState(0);
  const currentSentence = sentences[currentIndex] ?? '';

  // Split sentence into words and create shuffled order
  const originalWords = useMemo(
    () => currentSentence.split(/\s+/).filter(Boolean),
    [currentSentence]
  );

  const [shuffledWords, setShuffledWords] = useState<string[]>(() =>
    shuffle(originalWords)
  );
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showError, setShowError] = useState(false);

  const isLastSentence = currentIndex >= sentences.length - 1;

  // The user's constructed sentence
  const constructedWords = selectedIndices.map((i) => shuffledWords[i]);

  // ── Reshuffle on sentence change ────────────────
  const resetForSentence = useCallback(
    (idx: number) => {
      const words = sentences[idx]?.split(/\s+/).filter(Boolean) ?? [];
      const newShuffled = shuffle(words);
      setShuffledWords(newShuffled);
      setSelectedIndices([]);
      setIsCorrect(false);
      setShowError(false);
    },
    [sentences]
  );

  // ── Handle chip tap (add word) ──────────────────
  const handleChipTap = useCallback(
    (chipIndex: number) => {
      if (isCorrect) return;
      if (selectedIndices.includes(chipIndex)) return;

      const newSelected = [...selectedIndices, chipIndex];
      setSelectedIndices(newSelected);
      setShowError(false);

      // Check if all words placed
      if (newSelected.length === shuffledWords.length) {
        const constructed = newSelected.map((i) => shuffledWords[i]).join(' ');
        // Normalize punctuation/case for comparison
        const normalize = (s: string) =>
          s.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();

        if (normalize(constructed) === normalize(currentSentence)) {
          setIsCorrect(true);
          markScrambleSolved(currentIndex);
          addToast(
            isHebrew ? 'מושלם! שחזרת את המשפט! ⭐' : 'Perfect! Sentence reconstructed! ⭐',
            'success',
            2500
          );
        } else {
          setShowError(true);
          addToast(
            isHebrew ? 'כמעט! נסו שוב 💪' : 'Almost! Try again 💪',
            'warning',
            2500
          );
        }
      }
    },
    [isCorrect, selectedIndices, shuffledWords, currentSentence, currentIndex, isHebrew, addToast, markScrambleSolved]
  );

  // ── Remove last word from construction ──────────
  const handleRemoveLast = useCallback(() => {
    if (isCorrect) return;
    setSelectedIndices((prev) => prev.slice(0, -1));
    setShowError(false);
  }, [isCorrect]);

  // ── Reset current sentence ──────────────────────
  const handleReset = useCallback(() => {
    resetForSentence(currentIndex);
  }, [resetForSentence, currentIndex]);

  // ── Next sentence / finish ──────────────────────
  const handleNext = useCallback(() => {
    if (isLastSentence) {
      onComplete();
      return;
    }
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    resetForSentence(nextIdx);
  }, [isLastSentence, currentIndex, onComplete, resetForSentence]);

  const NextIcon = isHebrew ? ArrowLeft : ArrowRight;

  // ── All solved summary ──────────────────────────
  const allSolved = scrambleSolved.filter(Boolean).length >= sentences.length;
  if (allSolved && currentIndex >= sentences.length) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <Trophy size={48} className="text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-text-base mb-2">
          {t('activity.scrambleDone')}
        </h2>
        <p className="text-sm text-text-secondary mb-6">
          {t('activity.scrambleAllSolved')}
        </p>
        <Button variant="primary" size="lg" onClick={onComplete}>
          {t('activity.continue')}
        </Button>
      </motion.div>
    );
  }

  // ── Main game ───────────────────────────────────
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
          {t('activity.scrambleTitle')}
        </h2>
        <p className="text-xs text-text-secondary">
          {t('activity.scrambleInstructions')}
        </p>
      </div>

      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          {t('activity.questionOf', {
            current: currentIndex + 1,
            total: sentences.length,
          })}
        </span>
        {tts.supported && (
          <button
            onClick={() => tts.speak(currentSentence)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-surface hover:bg-surface-hover transition-colors text-xs font-medium"
            aria-label="Listen to sentence"
          >
            <Volume2 size={14} />
            <span>{isHebrew ? 'האזן' : 'Listen'}</span>
          </button>
        )}
      </div>

      <div className="w-full h-1.5 bg-surface-hover rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'var(--gradient-main)' }}
          initial={false}
          animate={{ width: `${((currentIndex + 1) / sentences.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: isHebrew ? -30 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isHebrew ? 30 : -30 }}
          transition={{ duration: 0.25 }}
        >
          <Card padding="lg">
            {/* Construction area — where placed words appear */}
            <div
              className={[
                'min-h-[60px] p-3 rounded-lg border-2 border-dashed mb-4 flex flex-wrap gap-2 items-start',
                isCorrect
                  ? 'border-green-400 bg-green-500/5'
                  : showError
                    ? 'border-red-400 bg-red-500/5'
                    : 'border-border bg-surface-hover/50',
              ].join(' ')}
              dir="ltr"
              lang="en"
            >
              {constructedWords.length === 0 && (
                <span className="text-sm text-text-secondary italic">
                  {isHebrew ? 'לחצו על המילים למטה כדי לבנות את המשפט' : 'Tap words below to build the sentence'}
                </span>
              )}

              {constructedWords.map((word, idx) => (
                <motion.span
                  key={`placed-${idx}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={[
                    'px-3 py-1.5 rounded-lg text-sm font-medium',
                    isCorrect
                      ? 'bg-green-500/20 text-green-700 border border-green-400'
                      : 'bg-primary/10 text-primary border border-primary/30',
                  ].join(' ')}
                >
                  {word}
                </motion.span>
              ))}

              {isCorrect && (
                <Sparkles size={18} className="text-green-500 ms-1 self-center" />
              )}
            </div>

            {/* Action buttons (undo / reset) */}
            {!isCorrect && constructedWords.length > 0 && (
              <div className="flex gap-2 mb-4">
                <button
                  onClick={handleRemoveLast}
                  className="text-xs px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover transition-colors text-text-secondary"
                >
                  {isHebrew ? 'בטל אחרון' : 'Undo'}
                </button>
                <button
                  onClick={handleReset}
                  className="text-xs px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover transition-colors text-text-secondary inline-flex items-center gap-1"
                >
                  <RotateCcw size={12} />
                  {isHebrew ? 'התחל מחדש' : 'Reset'}
                </button>
              </div>
            )}

            {/* Shuffled word chips */}
            <div className="flex flex-wrap gap-2" dir="ltr" lang="en">
              {shuffledWords.map((word, idx) => {
                const isPlaced = selectedIndices.includes(idx);

                return (
                  <motion.button
                    key={`chip-${idx}`}
                    onClick={() => handleChipTap(idx)}
                    disabled={isPlaced || isCorrect}
                    whileTap={!isPlaced && !isCorrect ? { scale: 0.95 } : undefined}
                    className={[
                      'px-3 py-2 rounded-lg border text-sm font-medium transition-all duration-200',
                      isPlaced
                        ? 'border-transparent bg-surface-hover/30 text-text-secondary/30 cursor-default'
                        : 'border-border bg-surface text-text-base hover:border-primary/40 hover:bg-primary/5 cursor-pointer',
                    ].join(' ')}
                  >
                    {word}
                  </motion.button>
                );
              })}
            </div>

            {/* Error retry hint */}
            {showError && !isCorrect && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-3 text-sm text-red-500 text-center"
              >
                {isHebrew ? 'הסדר לא נכון. נסו שוב!' : 'Wrong order. Try again!'}
              </motion.p>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Next / Finish button */}
      {isCorrect && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleNext}
            iconEnd={<NextIcon size={20} />}
          >
            {isLastSentence ? t('activity.seeResults') : t('activity.nextSentence')}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
