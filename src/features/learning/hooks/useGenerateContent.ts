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
import { supabase } from '@/services/supabase/client';
import type { CEFRLevel } from '@/types/learning';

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

const GENERATE_TIMEOUT_MS = 45_000; // 45 seconds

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
      console.log('[useGenerateContent] invoking edge function', {
        contentType,
        topicSlug,
        userLevel,
      });

      const { data: responseData, error: fnError } = await withTimeout(
        supabase.functions.invoke('generate-content', {
          body: {
            contentType,
            topicSlug,
            userLevel,
          },
        }),
        GENERATE_TIMEOUT_MS
      );

      console.log('[useGenerateContent] response received', {
        hasData: !!responseData,
        hasError: !!fnError,
      });

      // Ignore if a newer request has been fired
      if (currentRequestId !== requestIdRef.current) return;

      if (fnError) {
        console.error('[useGenerateContent] fnError:', fnError);
        setError(fnError.message || 'Failed to generate content');
        setIsLoading(false);
        return;
      }

      if (!responseData) {
        setError('No content returned from the server');
        setIsLoading(false);
        return;
      }

      // The Edge Function wraps the content: { ok, content, model, usage }
      // Extract the actual content payload
      const payload = (responseData as Record<string, unknown>);
      if (payload.ok === false) {
        setError((payload.error as string) || 'Content generation failed');
        setIsLoading(false);
        return;
      }
      const content = payload.content ?? responseData;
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
