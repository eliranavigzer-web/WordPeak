/**
 * Static placement-test question bank.
 *
 * 15 questions ordered from A0 (absolute beginner) through C1 (advanced).
 * The adaptive engine doesn't necessarily show all of them — it stops
 * early if the user can't answer at a given difficulty band.
 *
 * Each question has a bilingual prompt:
 *   - `text_en`: The question in English (the thing being tested)
 *   - `text_he`: A Hebrew instruction/context line shown above the English
 *
 * The `level` field indicates which CEFR band this question targets.
 */

import type { CEFRLevel } from '@/types/learning';

export interface PlacementQuestion {
  id: string;
  level: CEFRLevel;
  /** Hebrew instruction / context. */
  text_he: string;
  /** English question or sentence. */
  text_en: string;
  /** Answer options (always 4). */
  options: string[];
  /** The correct option (must exactly match one entry in `options`). */
  correctAnswer: string;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // ───────── A0  (3 questions) ─────────────────────────────────────

  {
    id: 'a0-1',
    level: 'A0',
    text_he: 'מה הצבע הזה באנגלית? 🔴',
    text_en: 'What color is this?',
    options: ['Blue', 'Red', 'Green', 'Yellow'],
    correctAnswer: 'Red',
  },
  {
    id: 'a0-2',
    level: 'A0',
    text_he: 'איך אומרים "שלום" באנגלית?',
    text_en: 'How do you say "שלום"?',
    options: ['Goodbye', 'Hello', 'Thanks', 'Sorry'],
    correctAnswer: 'Hello',
  },
  {
    id: 'a0-3',
    level: 'A0',
    text_he: 'מה המספר הזה באנגלית? 3️⃣',
    text_en: 'What number is this?',
    options: ['Five', 'Two', 'Three', 'Four'],
    correctAnswer: 'Three',
  },

  // ───────── A1  (3 questions) ─────────────────────────────────────

  {
    id: 'a1-1',
    level: 'A1',
    text_he: 'השלם את המשפט:',
    text_en: 'She ___ a student.',
    options: ['am', 'is', 'are', 'be'],
    correctAnswer: 'is',
  },
  {
    id: 'a1-2',
    level: 'A1',
    text_he: 'מה ההיפך של "big"?',
    text_en: 'What is the opposite of "big"?',
    options: ['Tall', 'Small', 'Fast', 'Old'],
    correctAnswer: 'Small',
  },
  {
    id: 'a1-3',
    level: 'A1',
    text_he: 'בחר את התשובה הנכונה:',
    text_en: 'How many days are in a week?',
    options: ['Five', 'Six', 'Seven', 'Eight'],
    correctAnswer: 'Seven',
  },

  // ───────── A2  (3 questions) ─────────────────────────────────────

  {
    id: 'a2-1',
    level: 'A2',
    text_he: 'השלם את המשפט:',
    text_en: 'I ___ to the park yesterday.',
    options: ['go', 'goes', 'went', 'going'],
    correctAnswer: 'went',
  },
  {
    id: 'a2-2',
    level: 'A2',
    text_he: 'בחר את המילה הנכונה:',
    text_en: 'There are ___ apples on the table.',
    options: ['much', 'a lot', 'some', 'any'],
    correctAnswer: 'some',
  },
  {
    id: 'a2-3',
    level: 'A2',
    text_he: 'מה המשמעות של המשפט?',
    text_en: '"Can I have a glass of water, please?" — This is a...',
    options: ['Command', 'Polite request', 'Question about ability', 'Complaint'],
    correctAnswer: 'Polite request',
  },

  // ───────── B1  (2 questions) ─────────────────────────────────────

  {
    id: 'b1-1',
    level: 'B1',
    text_he: 'בחר את המילה המתאימה ביותר:',
    text_en: 'If I ___ more time, I would travel the world.',
    options: ['have', 'had', 'will have', 'having'],
    correctAnswer: 'had',
  },
  {
    id: 'b1-2',
    level: 'B1',
    text_he: 'השלם את המשפט:',
    text_en: 'She has been living here ___ five years.',
    options: ['since', 'for', 'during', 'from'],
    correctAnswer: 'for',
  },

  // ───────── B2  (2 questions) ─────────────────────────────────────

  {
    id: 'b2-1',
    level: 'B2',
    text_he: 'בחר את המשמעות הנכונה:',
    text_en: '"He let the cat out of the bag." — This means:',
    options: [
      'He freed a trapped cat',
      'He revealed a secret',
      'He made a mistake',
      'He lost his pet',
    ],
    correctAnswer: 'He revealed a secret',
  },
  {
    id: 'b2-2',
    level: 'B2',
    text_he: 'בחר את המבנה הנכון:',
    text_en: 'Not only ___ the exam, but she also got the highest score.',
    options: [
      'she passed',
      'did she pass',
      'she did pass',
      'passed she',
    ],
    correctAnswer: 'did she pass',
  },

  // ───────── C1  (2 questions) ─────────────────────────────────────

  {
    id: 'c1-1',
    level: 'C1',
    text_he: 'בחר את המילה המדויקת ביותר:',
    text_en: 'The government\'s new policy was met with widespread ___ from environmental groups.',
    options: ['contempt', 'condemnation', 'condescension', 'contention'],
    correctAnswer: 'condemnation',
  },
  {
    id: 'c1-2',
    level: 'C1',
    text_he: 'מה הטון של המשפט?',
    text_en: '"Oh sure, because staying up until 3 AM studying is definitely the best way to prepare." — The tone is:',
    options: ['Encouraging', 'Neutral', 'Sarcastic', 'Angry'],
    correctAnswer: 'Sarcastic',
  },
];

/**
 * Maps a level to its 0-based index for scoring.
 */
export const LEVEL_ORDER: CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
