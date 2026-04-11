/**
 * useGenerateContent — hook for calling the AI content generation Edge Function.
 *
 * Invokes the Supabase `generate-content` Edge Function with the given
 * content type, topic slug, and user CEFR level. Returns the generated
 * data along with loading and error states.
 *
 * The hook triggers the request on mount (or when deps change) and
 * exposes a `refetch` callback to manually re-generate.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { CEFRLevel } from '@/types/learning';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// ─── Types ────────────────────────────────────────────────────────

export type ContentType = 'story' | 'quiz' | 'game' | 'conversation';

export interface GlossaryEntry {
  word: string;
  translation: string;
  partOfSpeech?: string;
  example?: string;
}

/** Legacy story-only shape (kept for type compat). */
export interface StoryContent {
  title: string;
  paragraphs: string[];
  glossary: GlossaryEntry[];
}

// ─── New expanded lesson schema (post-reading phase) ─────────────

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface MatchingPair {
  en: string;
  he: string;
}

export interface TrueFalseItem {
  statement: string;
  isTrue: boolean;
  explanation_he: string;
}

export interface HangmanWord {
  word: string;
  hint_he: string;
}

export interface LessonContent {
  story: {
    title: string;
    content: string;
    translation: string;
  };
  glossary: GlossaryEntry[];
  activities: {
    quiz: QuizQuestion[];
    matching: MatchingPair[];
    true_false: TrueFalseItem[];
    scramble_sentences: string[];
    hangman_words: HangmanWord[];
  };
}

export interface GenerateContentParams {
  contentType: ContentType;
  topicSlug: string;
  userLevel: CEFRLevel;
}

export interface UseGenerateContentResult<T = unknown> {
  /** The generated content returned by the Edge Function. */
  data: T | null;
  /** Whether the request is currently in-flight. */
  isLoading: boolean;
  /** Error message if the request failed. */
  error: string | null;
  /** Re-invoke the Edge Function (generates fresh content). */
  refetch: () => void;
}

// ─── Timeout helper ──────────────────────────────────────────────

const GENERATE_TIMEOUT_MS = 90_000; // 90 seconds — OpenAI needs time for full lesson content

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Request timed out — please try again.')),
      ms
    );
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

// ─── Hook ─────────────────────────────────────────────────────────

export function useGenerateContent<T = StoryContent>(
  params: GenerateContentParams
): UseGenerateContentResult<T> {
  const { contentType, topicSlug, userLevel } = params;

  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Track the current request so we can ignore stale responses
  const requestIdRef = useRef(0);

  const fetchContent = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);
    setData(null);

    try {
      console.log('[useGenerateContent] invoking edge function via direct fetch', {
        contentType,
        topicSlug,
        userLevel,
      });

      // Get current session token for Authorization header.
      // Read from localStorage to avoid supabase-js lock contention on page load.
      let accessToken: string | undefined;
      try {
        const stored = localStorage.getItem(
          `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
        );
        if (stored) {
          accessToken = JSON.parse(stored)?.access_token;
        }
      } catch {
        // Ignore — will call without user token (verify_jwt is off)
      }

      const response = await withTimeout(
        fetch(`${SUPABASE_URL}/functions/v1/generate-content`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_ANON_KEY,
            ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({ contentType, topicSlug, userLevel }),
        }),
        GENERATE_TIMEOUT_MS
      );

      // Ignore if a newer request has been fired
      if (currentRequestId !== requestIdRef.current) return;

      const payload = await response.json();

      console.log('[useGenerateContent] response received', {
        status: response.status,
        ok: payload.ok,
      });

      if (!response.ok || payload.ok === false) {
        const errMsg = payload.error || `Server error (${response.status})`;
        console.error('[useGenerateContent] server error:', errMsg);
        setError(errMsg);
        setIsLoading(false);
        return;
      }

      const content = payload.content ?? payload;
      setData(content as T);
      setIsLoading(false);
    } catch (err) {
      // Ignore if a newer request has been fired
      if (currentRequestId !== requestIdRef.current) return;

      console.error('[useGenerateContent] catch:', err);
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
      setIsLoading(false);
    }
  }, [contentType, topicSlug, userLevel]);

  // Auto-fetch on mount and when deps change
  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  return { data, isLoading, error, refetch: fetchContent };
}
