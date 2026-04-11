/**
 * StoryReader — renders an AI-generated story with vocabulary glossary.
 *
 * Displays the story title, paragraphs in a readable Card layout,
 * and an interactive glossary of highlighted vocabulary words with
 * Hebrew translations shown as tappable chips.
 *
 * The "Finish Lesson" button at the bottom triggers the parent's
 * onFinish callback to award XP and navigate away.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useTTS } from '@/hooks/useTTS';
import { BookOpen, Volume2, ChevronDown, ChevronUp, ArrowLeft, ArrowRight, Play, Square, Rabbit, Turtle } from 'lucide-react';
import type { LessonContent, GlossaryEntry } from '@/features/learning/hooks/useGenerateContent';

// ─── Props ────────────────────────────────────────────────────────

interface StoryReaderProps {
  /** The full lesson content returned by the Edge Function. */
  lesson: LessonContent;
  /** Called when the user taps "Continue to Activities". */
  onContinue: () => void;
}

// ─── Glossary Chip ────────────────────────────────────────────────

function GlossaryChip({ entry, onSpeak }: { entry: GlossaryEntry; onSpeak?: (text: string) => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <button
      onClick={() => setExpanded(!expanded)}
      className={[
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full',
        'text-sm font-medium transition-all duration-200',
        'border border-border',
        expanded
          ? 'bg-primary/10 border-primary text-primary'
          : 'bg-surface-hover text-text-base hover:border-primary/50',
      ].join(' ')}
    >
      <span className="font-semibold">{entry.word}</span>
      {expanded && (
        <>
          <span className="w-px h-3.5 bg-border mx-0.5" />
          <span className="text-text-secondary font-normal" dir="rtl">
            {entry.translation}
          </span>
          {entry.partOfSpeech && (
            <span className="text-[10px] text-text-secondary/70 italic">
              ({entry.partOfSpeech})
            </span>
          )}
          {onSpeak && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onSpeak(entry.word);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  onSpeak(entry.word);
                }
              }}
              className="p-0.5 rounded hover:bg-primary/20 transition-colors"
              aria-label={`Listen to "${entry.word}"`}
            >
              <Volume2 size={12} />
            </span>
          )}
        </>
      )}
    </button>
  );
}

// ─── Component ────────────────────────────────────────────────────

export function StoryReader({ lesson, onContinue }: StoryReaderProps) {
  const { t, i18n } = useTranslation();
  const isHebrew = i18n.language === 'he';
  const [glossaryOpen, setGlossaryOpen] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const tts = useTTS();

  const ContinueIcon = isHebrew ? ArrowLeft : ArrowRight;

  // Split content string into paragraphs
  const paragraphs = lesson.story.content
    .split(/\n\n+/)
    .filter((p) => p.trim().length > 0);

  // Map glossary entries to the GlossaryEntry shape the chip expects
  const glossaryEntries: GlossaryEntry[] = lesson.glossary.map((g) => ({
    word: g.word,
    translation: g.translation,
    example: g.example,
  }));

  return (
    <div className="flex flex-col gap-5">
      {/* ── Story Card ──────────────────────────────── */}
      <Card padding="none" className="overflow-hidden">
        {/* Title bar with gradient */}
        <div
          className="flex items-center gap-3 px-5 py-4"
          style={{ background: 'var(--gradient-main)' }}
        >
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm shrink-0">
            <BookOpen size={22} className="text-text-on-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold font-display text-text-on-primary leading-snug">
              {lesson.story.title}
            </h2>
          </div>
        </div>

        {/* TTS control bar */}
        {tts.supported && (
          <div className="flex items-center gap-2 px-5 py-2.5 border-b border-border bg-surface-hover/50">
            <button
              onClick={() => {
                if (tts.isPlaying) {
                  tts.stop();
                } else {
                  tts.speak(lesson.story.content);
                }
              }}
              className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                tts.isPlaying
                  ? 'bg-red-500/10 text-red-600 border border-red-300 hover:bg-red-500/20'
                  : 'bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20',
              ].join(' ')}
            >
              {tts.isPlaying ? (
                <>
                  <Square size={12} />
                  <span>{isHebrew ? 'עצור' : 'Stop'}</span>
                </>
              ) : (
                <>
                  <Play size={12} />
                  <span>{isHebrew ? 'השמע סיפור' : 'Listen'}</span>
                </>
              )}
            </button>

            <button
              onClick={tts.toggleSpeed}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-border bg-surface hover:bg-surface-hover transition-colors text-xs font-medium"
              aria-label={`Speed: ${tts.speed}x`}
            >
              {tts.speed === 1.0
                ? <Rabbit size={14} className="text-text-secondary" />
                : <Turtle size={14} className="text-primary" />}
              <span>{tts.speed}x</span>
            </button>
          </div>
        )}

        {/* Story body */}
        <div className="px-5 py-5 space-y-4">
          {paragraphs.map((paragraph, idx) => (
            <p
              key={idx}
              className="text-base leading-relaxed text-text-base"
              dir="ltr"
              lang="en"
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Hebrew translation toggle */}
        {lesson.story.translation && (
          <div className="px-5 pb-5">
            <button
              onClick={() => setShowTranslation(!showTranslation)}
              className="text-xs text-primary font-medium hover:underline"
            >
              {showTranslation
                ? (isHebrew ? 'הסתר תרגום' : 'Hide Translation')
                : (isHebrew ? 'הצג תרגום לעברית' : 'Show Hebrew Translation')}
            </button>
            {showTranslation && (
              <div className="mt-3 p-4 rounded-lg bg-surface-hover border border-border" dir="rtl">
                <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                  {lesson.story.translation}
                </p>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* ── Glossary Section ────────────────────────── */}
      {glossaryEntries.length > 0 && (
        <Card padding="none">
          {/* Glossary header (collapsible) */}
          <button
            onClick={() => setGlossaryOpen(!glossaryOpen)}
            className="flex items-center justify-between w-full px-5 py-3.5 text-start"
          >
            <div className="flex items-center gap-2">
              <Volume2 size={18} className="text-primary shrink-0" />
              <h3 className="text-base font-bold font-display text-text-base">
                {t('lesson.glossary')}
              </h3>
              <span className="text-xs text-text-secondary bg-surface-hover px-2 py-0.5 rounded-full">
                {glossaryEntries.length} {isHebrew ? 'מילים' : 'words'}
              </span>
            </div>
            {glossaryOpen ? (
              <ChevronUp size={18} className="text-text-secondary" />
            ) : (
              <ChevronDown size={18} className="text-text-secondary" />
            )}
          </button>

          {/* Glossary chips */}
          {glossaryOpen && (
            <div className="px-5 pb-4">
              <p className="text-xs text-text-secondary mb-3">
                {t('lesson.glossaryHint')}
              </p>
              <div className="flex flex-wrap gap-2">
                {glossaryEntries.map((entry, idx) => (
                  <GlossaryChip
                    key={idx}
                    entry={entry}
                    onSpeak={tts.supported ? tts.speak : undefined}
                  />
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ── Continue to Activities Button ─────────── */}
      <div className="pb-2">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={onContinue}
          iconEnd={<ContinueIcon size={20} />}
        >
          {t('lesson.continueToActivities')}
        </Button>
      </div>
    </div>
  );
}
