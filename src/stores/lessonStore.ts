/**
 * Lesson Store — manages the post-reading activity flow.
 *
 * Tracks which step the user is on (reading → choice → quiz/matching → summary)
 * and stores quiz answers / matching progress.
 */

import { create } from 'zustand';

// ─── Types ────────────────────────────────────────────────────────

export type LessonStep =
  | 'reading'
  | 'choice'
  | 'quiz'
  | 'matching'
  | 'true_false'
  | 'scramble'
  | 'hangman'
  | 'summary';

interface LessonState {
  /** Current lesson step */
  step: LessonStep;
  /** User's selected quiz answers (index = question number, value = chosen option index) */
  quizAnswers: number[];
  /** Current quiz question index */
  quizCurrentIndex: number;
  /** IDs of matched pairs in the matching game (e.g. "word-he_translation") */
  matchingProgress: string[];
  /** Whether the activity has been completed */
  activityCompleted: boolean;

  /** True/False answers: index = question, value = user's answer (true/false) */
  trueFalseAnswers: (boolean | null)[];
  /** Current true/false question index */
  trueFalseCurrentIndex: number;

  /** Scramble: whether each sentence has been solved */
  scrambleSolved: boolean[];

  /** Hangman: index of current word being guessed */
  hangmanCurrentIndex: number;
  /** Hangman: letters guessed per word */
  hangmanGuessedLetters: string[][];
  /** Hangman: wrong guesses count per word */
  hangmanWrongCounts: number[];

  // ── Actions ───────────────────────────────────────
  setStep: (step: LessonStep) => void;
  submitQuizAnswer: (questionIndex: number, answerIndex: number) => void;
  nextQuizQuestion: () => void;
  addMatchingPair: (pairId: string) => void;
  completeActivity: () => void;
  resetLesson: () => void;

  // True/False actions
  submitTrueFalseAnswer: (index: number, answer: boolean) => void;
  nextTrueFalseQuestion: () => void;

  // Scramble actions
  markScrambleSolved: (index: number) => void;

  // Hangman actions
  addHangmanLetter: (wordIndex: number, letter: string) => void;
  incrementHangmanWrong: (wordIndex: number) => void;
  nextHangmanWord: () => void;
}

// ─── Store ────────────────────────────────────────────────────────

export const useLessonStore = create<LessonState>((set) => ({
  step: 'reading',
  quizAnswers: [],
  quizCurrentIndex: 0,
  matchingProgress: [],
  activityCompleted: false,

  trueFalseAnswers: [],
  trueFalseCurrentIndex: 0,

  scrambleSolved: [],

  hangmanCurrentIndex: 0,
  hangmanGuessedLetters: [],
  hangmanWrongCounts: [],

  setStep: (step) => set({ step }),

  submitQuizAnswer: (questionIndex, answerIndex) =>
    set((state) => {
      const answers = [...state.quizAnswers];
      answers[questionIndex] = answerIndex;
      return { quizAnswers: answers };
    }),

  nextQuizQuestion: () =>
    set((state) => ({ quizCurrentIndex: state.quizCurrentIndex + 1 })),

  addMatchingPair: (pairId) =>
    set((state) => ({
      matchingProgress: [...state.matchingProgress, pairId],
    })),

  completeActivity: () => set({ activityCompleted: true, step: 'summary' }),

  resetLesson: () =>
    set({
      step: 'reading',
      quizAnswers: [],
      quizCurrentIndex: 0,
      matchingProgress: [],
      activityCompleted: false,
      trueFalseAnswers: [],
      trueFalseCurrentIndex: 0,
      scrambleSolved: [],
      hangmanCurrentIndex: 0,
      hangmanGuessedLetters: [],
      hangmanWrongCounts: [],
    }),

  // ── True/False ───────────────────────────────────
  submitTrueFalseAnswer: (index, answer) =>
    set((state) => {
      const answers = [...state.trueFalseAnswers];
      answers[index] = answer;
      return { trueFalseAnswers: answers };
    }),

  nextTrueFalseQuestion: () =>
    set((state) => ({ trueFalseCurrentIndex: state.trueFalseCurrentIndex + 1 })),

  // ── Scramble ─────────────────────────────────────
  markScrambleSolved: (index) =>
    set((state) => {
      const solved = [...state.scrambleSolved];
      solved[index] = true;
      return { scrambleSolved: solved };
    }),

  // ── Hangman ──────────────────────────────────────
  addHangmanLetter: (wordIndex, letter) =>
    set((state) => {
      const letters = state.hangmanGuessedLetters.map((arr) => [...arr]);
      if (!letters[wordIndex]) letters[wordIndex] = [];
      if (!letters[wordIndex].includes(letter)) {
        letters[wordIndex].push(letter);
      }
      return { hangmanGuessedLetters: letters };
    }),

  incrementHangmanWrong: (wordIndex) =>
    set((state) => {
      const counts = [...state.hangmanWrongCounts];
      counts[wordIndex] = (counts[wordIndex] ?? 0) + 1;
      return { hangmanWrongCounts: counts };
    }),

  nextHangmanWord: () =>
    set((state) => ({ hangmanCurrentIndex: state.hangmanCurrentIndex + 1 })),
}));
