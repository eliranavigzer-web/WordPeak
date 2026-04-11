/**
 * VocabularyVaultPage — main vocabulary hub.
 *
 * Two tabs:
 *   1. "Daily Practice" — flashcard review session (5-10 words).
 *   2. "All Words"      — scrollable dictionary of all learned words.
 *
 * Uses the existing progressStore.learnedWords as the data source.
 */

import { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Volume2, BookOpen, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppShell } from '@/components/layout/AppShell';
import { useTTS } from '@/hooks/useTTS';
import { useProgressStore } from '@/stores/progressStore';
import { Flashcard } from '../components/Flashcard';
import type { LearnedWord } from '@/types/database';

// ─── Types ───────────────────────────────────────────────────────

type Tab = 'practice' | 'allWords';

// ─── Helpers ────────────────────────────────────────────────────

/** Mastery ratio for a word: 0 → 1 */
function mastery(w: LearnedWord): number {
  if (w.times_seen === 0) return 0;
  return w.times_correct / w.times_seen;
}

/** Pick up to `count` words that need review, prioritizing weakest. */
function selectReviewWords(words: LearnedWord[], count: number): LearnedWord[] {
  if (words.length === 0) return [];

  // Sort by mastery ascending, then by last_seen ascending (oldest first)
  const sorted = [...words].sort((a, b) => {
    const mDiff = mastery(a) - mastery(b);
    if (Math.abs(mDiff) > 0.01) return mDiff;
    return new Date(a.last_seen_at).getTime() - new Date(b.last_seen_at).getTime();
  });

  return sorted.slice(0, Math.min(count, sorted.length));
}

/** Returns a Tailwind-compatible color class based on mastery ratio. */
function masteryColor(ratio: number): string {
  if (ratio >= 0.8) return 'bg-amber-400'; // Gold
  if (ratio >= 0.5) return 'bg-yellow-300'; // Yellow
  return 'bg-gray-300'; // Gray
}

function masteryLabel(ratio: number, t: (k: string) => string): string {
  if (ratio >= 0.8) return t('vault.mastered');
  if (ratio >= 0.5) return t('vault.learning');
  return t('vault.new');
}

// ─── Constants ───────────────────────────────────────────────────

const REVIEW_COUNT = 8;
const XP_PER_SESSION = 15;

// ─── Sub-components ─────────────────────────────────────────────

function WordItem({ word }: { word: LearnedWord }) {
  const { t } = useTranslation();
  const { speak, isPlaying } = useTTS();
  const ratio = mastery(word);

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors">
      {/* Mastery dot */}
      <span
        className={`shrink-0 w-3 h-3 rounded-full ${masteryColor(ratio)}`}
        title={masteryLabel(ratio, t)}
      />

      {/* Word info */}
      <div className="flex-1 min-w-0">
        <span className="block text-base font-semibold text-text-base truncate">
          {word.word_en}
        </span>
        <span className="block text-sm text-text-secondary truncate">
          {word.word_he}
        </span>
      </div>

      {/* Stats */}
      <span className="text-xs text-text-secondary whitespace-nowrap">
        {word.times_correct}/{word.times_seen}
      </span>

      {/* TTS */}
      <button
        onClick={() => speak(word.word_en)}
        className="shrink-0 p-1.5 rounded-full hover:bg-primary-light text-primary transition-colors"
        aria-label={`${t('vault.listen')} ${word.word_en}`}
      >
        <Volume2 size={18} className={isPlaying ? 'animate-pulse' : ''} />
      </button>
    </div>
  );
}

// ─── Practice Session Summary ────────────────────────────────────

interface SummaryProps {
  total: number;
  correct: number;
  onRestart: () => void;
  onGoToWords: () => void;
}

function PracticeSummary({ total, correct, onRestart, onGoToWords }: SummaryProps) {
  const { t } = useTranslation();
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center text-center gap-4 py-8"
    >
      <span className="text-5xl">🎉</span>
      <h2 className="text-2xl font-bold font-display text-primary">
        {t('vault.sessionDone')}
      </h2>
      <p className="text-text-secondary">
        {t('vault.sessionScore', { correct, total, pct })}
      </p>
      <p className="text-sm font-semibold text-accent">
        +{XP_PER_SESSION} XP
      </p>

      <div className="flex gap-3 mt-4 w-full max-w-xs">
        <button
          onClick={onRestart}
          className="flex-1 py-3 rounded-xl bg-primary text-text-on-primary font-semibold hover:bg-primary-hover transition-colors"
        >
          {t('vault.practiceAgain')}
        </button>
        <button
          onClick={onGoToWords}
          className="flex-1 py-3 rounded-xl bg-surface border border-border text-text-base font-semibold hover:bg-surface-hover transition-colors"
        >
          {t('vault.viewWords')}
        </button>
      </div>
    </motion.div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────

export default function VocabularyVaultPage() {
  const { t } = useTranslation();
  const learnedWords = useProgressStore((s) => s.learnedWords);
  const updateWordStats = useProgressStore((s) => s.updateWordStats);

  const [activeTab, setActiveTab] = useState<Tab>('practice');

  // ── Practice state ─────────────────────────────
  const [reviewWords, setReviewWords] = useState<LearnedWord[]>(() =>
    selectReviewWords(learnedWords, REVIEW_COUNT)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);

  const currentWord = reviewWords[currentIdx] as LearnedWord | undefined;
  const totalInSession = reviewWords.length;

  const handleAnswer = useCallback(
    (isCorrect: boolean) => {
      if (!currentWord) return;

      updateWordStats(currentWord.word_en, isCorrect);
      if (isCorrect) setSessionCorrect((c) => c + 1);

      // Move to next or finish
      if (currentIdx + 1 >= totalInSession) {
        setSessionDone(true);
      } else {
        setCurrentIdx((i) => i + 1);
      }
    },
    [currentWord, currentIdx, totalInSession, updateWordStats]
  );

  const restartPractice = useCallback(() => {
    const fresh = selectReviewWords(learnedWords, REVIEW_COUNT);
    setReviewWords(fresh);
    setCurrentIdx(0);
    setSessionCorrect(0);
    setSessionDone(false);
  }, [learnedWords]);

  // ── All-words sorted alphabetically ────────────
  const sortedWords = useMemo(
    () => [...learnedWords].sort((a, b) => a.word_en.localeCompare(b.word_en)),
    [learnedWords]
  );

  // ── Empty state ────────────────────────────────
  const isEmpty = learnedWords.length === 0;

  return (
    <AppShell>
      {/* ── Page header ── */}
      <div className="mb-5">
        <h1 className="text-2xl font-bold font-display text-text-base">
          {t('vault.title')}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          {t('vault.subtitle', { count: learnedWords.length })}
        </p>
      </div>

      {/* ── Tab toggle ── */}
      <div className="flex rounded-xl bg-surface border border-border p-1 mb-6">
        <TabButton
          active={activeTab === 'practice'}
          onClick={() => setActiveTab('practice')}
          icon={<Brain size={16} />}
          label={t('vault.tabPractice')}
        />
        <TabButton
          active={activeTab === 'allWords'}
          onClick={() => setActiveTab('allWords')}
          icon={<BookOpen size={16} />}
          label={t('vault.tabAllWords')}
        />
      </div>

      {/* ── Tab content ── */}
      <AnimatePresence mode="wait">
        {activeTab === 'practice' ? (
          <motion.div
            key="practice"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {isEmpty ? (
              <EmptyState message={t('vault.emptyPractice')} />
            ) : sessionDone ? (
              <PracticeSummary
                total={totalInSession}
                correct={sessionCorrect}
                onRestart={restartPractice}
                onGoToWords={() => setActiveTab('allWords')}
              />
            ) : currentWord ? (
              <div className="flex flex-col items-center">
                {/* Progress indicator */}
                <div className="w-full max-w-xs mb-6">
                  <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                    <span>{t('vault.card', { current: currentIdx + 1, total: totalInSession })}</span>
                    <span>{sessionCorrect} ✓</span>
                  </div>
                  <div className="h-2 rounded-full bg-border overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={false}
                      animate={{ width: `${((currentIdx) / totalInSession) * 100}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>

                <Flashcard
                  word={currentWord}
                  onAnswer={handleAnswer}
                  index={currentIdx}
                />
              </div>
            ) : null}
          </motion.div>
        ) : (
          <motion.div
            key="allWords"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {isEmpty ? (
              <EmptyState message={t('vault.emptyWords')} />
            ) : (
              <div className="flex flex-col gap-2">
                {sortedWords.map((w) => (
                  <WordItem key={w.id} word={w} />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}

// ─── Small UI pieces ────────────────────────────────────────────

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
        active
          ? 'bg-primary text-text-on-primary shadow-sm'
          : 'text-text-secondary hover:text-text-base',
      ].join(' ')}
    >
      {icon}
      {label}
    </button>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <BookOpen size={48} className="text-text-secondary opacity-40 mb-4" />
      <p className="text-text-secondary">{message}</p>
    </div>
  );
}
