/**
 * Unit Tests — lessonStore
 *
 * Tests the lesson flow state machine for all 5 game types:
 * Quiz, Matching, True/False, Scramble, Hangman.
 *
 * Verifies step transitions, answer recording, and reset behavior.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useLessonStore } from '@/stores/lessonStore';

describe('lessonStore', () => {
  beforeEach(() => {
    useLessonStore.getState().resetLesson();
  });

  // ── Initial State ─────────────────────────────────

  it('starts in reading step with clean state', () => {
    const state = useLessonStore.getState();
    expect(state.step).toBe('reading');
    expect(state.quizAnswers).toEqual([]);
    expect(state.matchingProgress).toEqual([]);
    expect(state.trueFalseAnswers).toEqual([]);
    expect(state.scrambleSolved).toEqual([]);
    expect(state.hangmanGuessedLetters).toEqual([]);
    expect(state.activityCompleted).toBe(false);
  });

  // ── Step Transitions ──────────────────────────────

  it('transitions through reading → choice → activity → summary', () => {
    const store = useLessonStore.getState();

    store.setStep('choice');
    expect(useLessonStore.getState().step).toBe('choice');

    store.setStep('quiz');
    expect(useLessonStore.getState().step).toBe('quiz');

    store.completeActivity();
    expect(useLessonStore.getState().step).toBe('summary');
    expect(useLessonStore.getState().activityCompleted).toBe(true);
  });

  // ── Quiz ──────────────────────────────────────────

  describe('Quiz game type', () => {
    it('records answers at the correct indices', () => {
      const store = useLessonStore.getState();

      store.submitQuizAnswer(0, 2);
      store.submitQuizAnswer(1, 0);
      store.submitQuizAnswer(2, 3);

      const answers = useLessonStore.getState().quizAnswers;
      expect(answers[0]).toBe(2);
      expect(answers[1]).toBe(0);
      expect(answers[2]).toBe(3);
    });

    it('overwrites a previous answer for the same question', () => {
      const store = useLessonStore.getState();

      store.submitQuizAnswer(0, 1);
      store.submitQuizAnswer(0, 3); // change mind

      expect(useLessonStore.getState().quizAnswers[0]).toBe(3);
    });

    it('advances the quiz question index', () => {
      const store = useLessonStore.getState();

      expect(useLessonStore.getState().quizCurrentIndex).toBe(0);
      store.nextQuizQuestion();
      expect(useLessonStore.getState().quizCurrentIndex).toBe(1);
      store.nextQuizQuestion();
      expect(useLessonStore.getState().quizCurrentIndex).toBe(2);
    });
  });

  // ── Matching ──────────────────────────────────────

  describe('Matching game type', () => {
    it('accumulates matched pair IDs', () => {
      const store = useLessonStore.getState();

      store.addMatchingPair('cat_חתול');
      store.addMatchingPair('dog_כלב');

      const progress = useLessonStore.getState().matchingProgress;
      expect(progress).toEqual(['cat_חתול', 'dog_כלב']);
    });
  });

  // ── True/False ────────────────────────────────────

  describe('True/False game type', () => {
    it('records true/false answers at correct indices', () => {
      const store = useLessonStore.getState();

      store.submitTrueFalseAnswer(0, true);
      store.submitTrueFalseAnswer(1, false);
      store.submitTrueFalseAnswer(2, true);

      const answers = useLessonStore.getState().trueFalseAnswers;
      expect(answers[0]).toBe(true);
      expect(answers[1]).toBe(false);
      expect(answers[2]).toBe(true);
    });

    it('advances the true/false question index', () => {
      const store = useLessonStore.getState();

      expect(useLessonStore.getState().trueFalseCurrentIndex).toBe(0);
      store.nextTrueFalseQuestion();
      expect(useLessonStore.getState().trueFalseCurrentIndex).toBe(1);
    });
  });

  // ── Scramble ──────────────────────────────────────

  describe('Scramble game type', () => {
    it('marks individual sentences as solved', () => {
      const store = useLessonStore.getState();

      store.markScrambleSolved(0);
      store.markScrambleSolved(2);

      const solved = useLessonStore.getState().scrambleSolved;
      expect(solved[0]).toBe(true);
      expect(solved[1]).toBeUndefined(); // not touched
      expect(solved[2]).toBe(true);
    });
  });

  // ── Hangman ───────────────────────────────────────

  describe('Hangman game type', () => {
    it('adds guessed letters for a specific word', () => {
      const store = useLessonStore.getState();

      store.addHangmanLetter(0, 'a');
      store.addHangmanLetter(0, 'e');
      store.addHangmanLetter(1, 'x');

      const letters = useLessonStore.getState().hangmanGuessedLetters;
      expect(letters[0]).toEqual(['a', 'e']);
      expect(letters[1]).toEqual(['x']);
    });

    it('does not add duplicate letters for the same word', () => {
      const store = useLessonStore.getState();

      store.addHangmanLetter(0, 'a');
      store.addHangmanLetter(0, 'a');

      expect(useLessonStore.getState().hangmanGuessedLetters[0]).toEqual(['a']);
    });

    it('increments wrong-guess count per word', () => {
      const store = useLessonStore.getState();

      store.incrementHangmanWrong(0);
      store.incrementHangmanWrong(0);
      store.incrementHangmanWrong(1);

      const counts = useLessonStore.getState().hangmanWrongCounts;
      expect(counts[0]).toBe(2);
      expect(counts[1]).toBe(1);
    });

    it('advances to the next word', () => {
      const store = useLessonStore.getState();

      expect(useLessonStore.getState().hangmanCurrentIndex).toBe(0);
      store.nextHangmanWord();
      expect(useLessonStore.getState().hangmanCurrentIndex).toBe(1);
    });
  });

  // ── Reset ─────────────────────────────────────────

  it('resets all game state cleanly', () => {
    const store = useLessonStore.getState();

    // Dirty up the state
    store.setStep('quiz');
    store.submitQuizAnswer(0, 1);
    store.addMatchingPair('test');
    store.submitTrueFalseAnswer(0, true);
    store.markScrambleSolved(0);
    store.addHangmanLetter(0, 'z');
    store.completeActivity();

    // Reset
    store.resetLesson();
    const fresh = useLessonStore.getState();

    expect(fresh.step).toBe('reading');
    expect(fresh.quizAnswers).toEqual([]);
    expect(fresh.quizCurrentIndex).toBe(0);
    expect(fresh.matchingProgress).toEqual([]);
    expect(fresh.activityCompleted).toBe(false);
    expect(fresh.trueFalseAnswers).toEqual([]);
    expect(fresh.trueFalseCurrentIndex).toBe(0);
    expect(fresh.scrambleSolved).toEqual([]);
    expect(fresh.hangmanCurrentIndex).toBe(0);
    expect(fresh.hangmanGuessedLetters).toEqual([]);
    expect(fresh.hangmanWrongCounts).toEqual([]);
  });
});
