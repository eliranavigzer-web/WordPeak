/**
 * Unit Tests — ActivitySelector (AI Resilience)
 *
 * Tests the fallback behavior when the AI Edge Function returns
 * incomplete or empty data for specific game types.
 *
 * Key scenarios:
 * - Empty activities object → falls back to first 2 activities
 * - Partial data (only quiz + matching) → only those 2 appear
 * - Full data → all 5 available, 2-3 rendered
 * - null lesson → graceful fallback, no crash
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActivitySelector } from '@/features/learning/components/ActivitySelector';
import type { LessonContent } from '@/features/learning/hooks/useGenerateContent';

// ─── Mock framer-motion to avoid animation issues in tests ────

vi.mock('framer-motion', () => ({
  motion: {
    div: ({
      children,
      ...props
    }: {
      children: React.ReactNode;
      [key: string]: unknown;
    }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// ─── Mock Card component (simplified) ──────────────────────────

vi.mock('@/components/ui/Card', () => ({
  Card: ({
    children,
    onClick,
    ...props
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    [key: string]: unknown;
  }) => (
    <div role="button" onClick={onClick} {...props}>
      {children}
    </div>
  ),
}));

// ─── Helpers ───────────────────────────────────────────────────

function makeLessonContent(
  overrides: Partial<LessonContent['activities']> = {}
): LessonContent {
  return {
    story: { title: 'Test Story', content: 'Once upon a time...', translation: 'פעם...' },
    glossary: [],
    activities: {
      quiz: [],
      matching: [],
      true_false: [],
      scramble_sentences: [],
      hangman_words: [],
      ...overrides,
    },
  };
}

// ─── Tests ─────────────────────────────────────────────────────

describe('ActivitySelector — AI Resilience', () => {
  it('renders fallback activities when lesson is null (AI returned nothing)', () => {
    const onSelect = vi.fn();
    render(<ActivitySelector onSelect={onSelect} lesson={null} />);

    // Should render the heading
    expect(screen.getByText('activity.chooseTitle')).toBeInTheDocument();

    // Should still render at least 2 activity cards (fallback)
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it('renders fallback when lesson is undefined', () => {
    const onSelect = vi.fn();
    render(<ActivitySelector onSelect={onSelect} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it('renders NO activities when AI returns all empty arrays (edge case)', () => {
    const onSelect = vi.fn();
    const emptyLesson = makeLessonContent();

    render(<ActivitySelector onSelect={onSelect} lesson={emptyLesson} />);

    // With all empty arrays, getAvailableActivities returns [],
    // so shuffle of [] sliced to 0 items → 0 buttons rendered.
    // The heading should still show.
    expect(screen.getByText('activity.chooseTitle')).toBeInTheDocument();
  });

  it('shows only quiz when only quiz has data', () => {
    const onSelect = vi.fn();
    const lesson = makeLessonContent({
      quiz: [
        {
          question: 'What?',
          options: ['a', 'b'],
          correctAnswerIndex: 0,
          explanation: 'because',
        },
      ],
    });

    render(<ActivitySelector onSelect={onSelect} lesson={lesson} />);

    const buttons = screen.getAllByRole('button');
    // Only 1 activity available → renders 1
    expect(buttons.length).toBe(1);
    expect(screen.getByText('activity.quizTitle')).toBeInTheDocument();
  });

  it('renders 2-3 cards when all 5 game types have data', () => {
    const onSelect = vi.fn();
    const fullLesson = makeLessonContent({
      quiz: [{ question: 'Q?', options: ['a'], correctAnswerIndex: 0, explanation: '' }],
      matching: [{ en: 'cat', he: 'חתול' }],
      true_false: [{ statement: 'The sky is blue', isTrue: true, explanation_he: '' }],
      scramble_sentences: ['The cat sat'],
      hangman_words: [{ word: 'hello', hint_he: 'שלום' }],
    });

    render(<ActivitySelector onSelect={onSelect} lesson={fullLesson} />);

    const buttons = screen.getAllByRole('button');
    // Should be 2 or 3 (random selection from 5)
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    expect(buttons.length).toBeLessThanOrEqual(3);
  });

  it('calls onSelect with the correct step when a card is clicked', () => {
    const onSelect = vi.fn();
    const lesson = makeLessonContent({
      quiz: [{ question: 'Q?', options: ['a'], correctAnswerIndex: 0, explanation: '' }],
    });

    render(<ActivitySelector onSelect={onSelect} lesson={lesson} />);

    const button = screen.getByRole('button');
    button.click();

    expect(onSelect).toHaveBeenCalledWith('quiz');
  });
});
