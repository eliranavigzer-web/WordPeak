/**
 * useTTS — custom hook for Web Speech API text-to-speech.
 *
 * Provides `speak(text)`, `stop()`, and a speed toggle (1.0 ↔ 0.8)
 * so learners can slow down English audio. Prefers en-US / en-GB voices.
 *
 * Automatically cancels speech on unmount to avoid orphaned utterances.
 */

import { useState, useCallback, useEffect, useRef } from 'react';

// ─── Types ────────────────────────────────────────────────────────

export type TTSSpeed = 1.0 | 0.8;

export interface UseTTSReturn {
  /** Whether speech is currently playing. */
  isPlaying: boolean;
  /** Current playback rate (1.0 = normal, 0.8 = slow). */
  speed: TTSSpeed;
  /** Speak the given English text. Cancels any ongoing speech first. */
  speak: (text: string) => void;
  /** Toggle speed between 1.0 and 0.8. */
  toggleSpeed: () => void;
  /** Cancel any ongoing speech. */
  stop: () => void;
  /** Whether the browser supports speechSynthesis at all. */
  supported: boolean;
}

// ─── Voice selection helper ──────────────────────────────────────

/**
 * Picks the best English voice available.
 * Priority: en-US → en-GB → any en-* → first available → null.
 */
function pickEnglishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const byLang = (lang: string) =>
    voices.find((v) => v.lang.startsWith(lang));

  return byLang('en-US') ?? byLang('en-GB') ?? byLang('en') ?? voices[0] ?? null;
}

// ─── Hook ─────────────────────────────────────────────────────────

export function useTTS(): UseTTSReturn {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<TTSSpeed>(1.0);

  // Keep a ref to the current utterance so we can cancel it
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Voices may load async in some browsers — force a re-pick on voiceschanged
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (!supported) return;

    function loadVoices() {
      voiceRef.current = pickEnglishVoice();
    }

    loadVoices(); // immediate attempt
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, [supported]);

  // ── Cleanup on unmount ────────────────────────────
  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  // ── speak ─────────────────────────────────────────
  const speak = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return;

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = speed;

      // Use the cached voice if available
      if (voiceRef.current) {
        utterance.voice = voiceRef.current;
      }

      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [supported, speed]
  );

  // ── stop ──────────────────────────────────────────
  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
  }, [supported]);

  // ── toggleSpeed ───────────────────────────────────
  const toggleSpeed = useCallback(() => {
    setSpeed((prev) => (prev === 1.0 ? 0.8 : 1.0));
  }, []);

  return { isPlaying, speed, speak, toggleSpeed, stop, supported };
}
