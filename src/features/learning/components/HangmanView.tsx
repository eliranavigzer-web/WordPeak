/**
 * HangmanView — classic word-guessing game.
 *
 * Uses glossary words with Hebrew translation as a hint.
 * Shows a visual keyboard for letter selection and a
 * hangman stick-figure that progresses with each wrong guess.
 *
 * Max 6 wrong guesses per word.
 */

import { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useUIStore } from '@/stores/uiStore';
import { useLessonStore } from '@/stores/lessonStore';
import { useTTS } from '@/hooks/useTTS';
import { ArrowLeft, ArrowRight, Trophy, Volume2, Lightbulb } from 'lucide-react';
import type { HangmanWord } from '@/features/learning/hooks/useGenerateContent';

// ─── Constants ────────────────────────────────────────────────────

const MAX_WRONG = 6;
const KEYBOARD_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

// ─── Props ────────────────────────────────────────────────────────

interface HangmanViewProps {
  words: HangmanWord[];
  onComplete: () => void;
}

// ─── Hangman SVG ──────────────────────────────────────────────────

function HangmanFigure({ wrongCount }: { wrongCount: number }) {
  return (
    <svg
      viewBox="0 0 120 140"
      className="w-28 h-32 mx-auto"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Gallows — always visible */}
      <line x1="10" y1="130" x2="50" y2="130" stroke="currentColor" strokeWidth="3" className="text-text-secondary" />
      <line x1="30" y1="130" x2="30" y2="10" stroke="currentColor" strokeWidth="3" className="text-text-secondary" />
      <line x1="30" y1="10" x2="80" y2="10" stroke="currentColor" strokeWidth="3" className="text-text-secondary" />
      <line x1="80" y1="10" x2="80" y2="25" stroke="currentColor" strokeWidth="3" className="text-text-secondary" />

      {/* Head */}
      {wrongCount >= 1 && (
        <circle cx="80" cy="35" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-red-400" />
      )}
      {/* Body */}
      {wrongCount >= 2 && (
        <line x1="80" y1="45" x2="80" y2="80" stroke="currentColor" strokeWidth="2.5" className="text-red-400" />
      )}
      {/* Left arm */}
      {wrongCount >= 3 && (
        <line x1="80" y1="55" x2="60" y2="70" stroke="currentColor" strokeWidth="2.5" className="text-red-400" />
      )}
      {/* Right arm */}
      {wrongCount >= 4 && (
        <line x1="80" y1="55" x2="100" y2="70" stroke="currentColor" strokeWidth="2.5" className="text-red-400" />
      )}
      {/* Left leg */}
      {wrongCount >= 5 && (
        <line x1="80" y1="80" x2="60" y2="105" stroke="currentColor" strokeWidth="2.5" className="text-red-400" />
      )}
      {/* Right leg */}
      {wrongCount >= 6 && (
        <line x1="80" y1="80" x2="100" y2="105" stroke="currentColor" strokeWidth="2.5" className="text-red-400" />
      )}
    </svg>
  );
}

// ─── Component ────────────────────────────────────────────────────

export function HangmanView({ words, onComplete }: HangmanViewProps) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';
  const addToast = useUIStore((s) => s.addToast);
  const {
    hangmanCurrentIndex,
    hangmanGuessedLetters,
    hangmanWrongCounts,
    addHangmanLetter,
    incrementHangmanWrong,
    nextHangmanWord,
  } = useLessonStore();
  const tts = useTTS();

  const [, setShowResult] = useState(false);

  const currentWord = words[hangmanCurrentIndex];
  const isLastWord = hangmanCurrentIndex >= words.length - 1;
  const guessedLetters = hangmanGuessedLetters[hangmanCurrentIndex] ?? [];
  const wrongCount = hangmanWrongCounts[hangmanCurrentIndex] ?? 0;

  const wordLetters = useMemo(
    () => (currentWord?.word ?? '').toUpperCase().split(''),
    [currentWord]
  );

  const isWordSolved = wordLetters.every((l) => guessedLetters.includes(l));
  const isWordFailed = wrongCount >= MAX_WRONG;

  // Track wins across words
  const wordsWon = useMemo(() => {
    let count = 0;
    for (let i = 0; i < words.length; i++) {
      const letters = hangmanGuessedLetters[i] ?? [];
      const target = words[i].word.toUpperCase().split('');
      if (target.every((l) => letters.includes(l))) count++;
    }
    return count;
  }, [words, hangmanGuessedLetters]);

  // ── Handle letter press ─────────────────────────
  const handleLetterPress = useCallback(
    (letter: string) => {
      if (isWordSolved || isWordFailed || guessedLetters.includes(letter)) return;

      addHangmanLetter(hangmanCurrentIndex, letter);

      if (!wordLetters.includes(letter)) {
        incrementHangmanWrong(hangmanCurrentIndex);

        // Check if this guess causes failure
        const newWrongCount = wrongCount + 1;
        if (newWrongCount >= MAX_WRONG) {
          setShowResult(true);
          addToast(
            isHebrew ? `המילה הייתה: ${currentWord.word}` : `The word was: ${currentWord.word}`,
            'warning',
            3000
          );
        }
      } else {
        // Check if this guess solves the word
        const newGuessed = [...guessedLetters, letter];
        if (wordLetters.every((l) => newGuessed.includes(l))) {
          setShowResult(true);
          addToast(
            isHebrew ? 'מעולה! ניחשת את המילה! 🎉' : 'Amazing! You guessed the word! 🎉',
            'success',
            2500
          );
        }
      }
    },
    [
      isWordSolved, isWordFailed, guessedLetters, wordLetters,
      hangmanCurrentIndex, wrongCount, currentWord, isHebrew,
      addHangmanLetter, incrementHangmanWrong, addToast,
    ]
  );

  // ── Next word / finish ──────────────────────────
  const handleNext = useCallback(() => {
    if (isLastWord) {
      onComplete();
      return;
    }
    setShowResult(false);
    nextHangmanWord();
  }, [isLastWord, onComplete, nextHangmanWord]);

  const NextIcon = isHebrew ? ArrowLeft : ArrowRight;

  // ── All words done summary ──────────────────────
  if (hangmanCurrentIndex >= words.length) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <Trophy size={48} className="text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-text-base mb-2">
          {t('activity.hangmanDone')}
        </h2>
        <p className="text-lg text-text-secondary mb-6">
          {wordsWon}/{words.length} {t('activity.wordsGuessed')}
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
          {t('activity.hangmanTitle')}
        </h2>
        <p className="text-xs text-text-secondary">
          {t('activity.hangmanInstructions')}
        </p>
      </div>

      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          {t('activity.questionOf', {
            current: hangmanCurrentIndex + 1,
            total: words.length,
          })}
        </span>
        <span className="font-medium text-primary">
          {wordsWon} {t('activity.wordsGuessed')}
        </span>
      </div>

      <div className="w-full h-1.5 bg-surface-hover rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'var(--gradient-main)' }}
          initial={false}
          animate={{ width: `${((hangmanCurrentIndex + 1) / words.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={hangmanCurrentIndex}
          initial={{ opacity: 0, x: isHebrew ? -30 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isHebrew ? 30 : -30 }}
          transition={{ duration: 0.25 }}
        >
          <Card padding="lg" className="flex flex-col items-center gap-4">
            {/* Hangman figure */}
            <HangmanFigure wrongCount={wrongCount} />

            {/* Wrong guess counter */}
            <p className="text-xs text-text-secondary">
              {isHebrew
                ? `${MAX_WRONG - wrongCount} ניסיונות נותרו`
                : `${MAX_WRONG - wrongCount} guesses left`}
            </p>

            {/* Hebrew hint */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20">
              <Lightbulb size={16} className="text-primary shrink-0" />
              <span className="text-sm font-medium text-text-base" dir="rtl">
                {currentWord.hint_he}
              </span>
            </div>

            {/* Word display — letters or blanks */}
            <div className="flex gap-2 justify-center flex-wrap" dir="ltr" lang="en">
              {wordLetters.map((letter, idx) => {
                const isRevealed = guessedLetters.includes(letter) || isWordFailed;

                return (
                  <motion.div
                    key={idx}
                    initial={false}
                    animate={
                      isRevealed && !isWordFailed
                        ? { scale: [1, 1.15, 1] }
                        : {}
                    }
                    className={[
                      'w-9 h-11 flex items-center justify-center border-b-2 text-lg font-bold',
                      isWordFailed && !guessedLetters.includes(letter)
                        ? 'text-red-500 border-red-400'
                        : isRevealed
                          ? 'text-primary border-primary'
                          : 'text-transparent border-text-secondary',
                    ].join(' ')}
                  >
                    {isRevealed ? letter : '_'}
                  </motion.div>
                );
              })}
            </div>

            {/* TTS for the word when solved */}
            {(isWordSolved || isWordFailed) && tts.supported && (
              <button
                onClick={() => tts.speak(currentWord.word)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface hover:bg-surface-hover transition-colors text-xs font-medium text-text-secondary hover:text-primary"
                aria-label="Listen to word"
              >
                <Volume2 size={14} />
                <span>{currentWord.word}</span>
              </button>
            )}

            {/* Keyboard */}
            {!isWordSolved && !isWordFailed && (
              <div className="flex flex-col items-center gap-1.5 w-full mt-2">
                {KEYBOARD_ROWS.map((row, rowIdx) => (
                  <div key={rowIdx} className="flex gap-1 justify-center">
                    {row.split('').map((letter) => {
                      const isGuessed = guessedLetters.includes(letter);
                      const isWrongGuess = isGuessed && !wordLetters.includes(letter);
                      const isCorrectGuess = isGuessed && wordLetters.includes(letter);

                      return (
                        <button
                          key={letter}
                          onClick={() => handleLetterPress(letter)}
                          disabled={isGuessed}
                          className={[
                            'w-8 h-10 rounded-md text-sm font-bold transition-all duration-150',
                            'flex items-center justify-center',
                            isCorrectGuess
                              ? 'bg-green-500/20 text-green-600 border border-green-400'
                              : isWrongGuess
                                ? 'bg-red-500/10 text-red-400/50 border border-red-300/30'
                                : 'bg-surface border border-border text-text-base hover:bg-primary/10 hover:border-primary/40 active:scale-95',
                            isGuessed ? 'cursor-default' : 'cursor-pointer',
                          ].join(' ')}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            {/* Result message */}
            {(isWordSolved || isWordFailed) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={[
                  'px-4 py-3 rounded-lg text-sm font-medium text-center w-full',
                  isWordSolved
                    ? 'bg-green-500/10 text-green-700 border border-green-400/30'
                    : 'bg-red-500/10 text-red-600 border border-red-400/30',
                ].join(' ')}
              >
                {isWordSolved
                  ? isHebrew ? 'כל הכבוד! ניחשת נכון! 🎉' : 'Well done! You got it! 🎉'
                  : isHebrew ? `המילה הייתה: ${currentWord.word}` : `The word was: ${currentWord.word}`}
              </motion.div>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Next / Finish button */}
      {(isWordSolved || isWordFailed) && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleNext}
            iconEnd={<NextIcon size={20} />}
          >
            {isLastWord ? t('activity.seeResults') : t('activity.nextWord')}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
