/**
 * Vitest Global Setup
 *
 * - Mocks Supabase client so unit tests never hit the network.
 * - Extends expect with DOM matchers (@testing-library/jest-dom).
 */

import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// ─── Global Supabase Mock ──────────────────────────────────────
// Every service file imports from '@/services/supabase/client'.
// We mock the entire module so no real network calls are made.

const mockSupabaseChain = {
  select: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  upsert: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  single: vi.fn().mockResolvedValue({ data: null, error: null }),
  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
};

vi.mock('@/services/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({ ...mockSupabaseChain })),
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    functions: {
      invoke: vi.fn().mockResolvedValue({ data: null, error: null }),
    },
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn(),
    })),
    removeChannel: vi.fn(),
  },
}));

// ─── i18next mock (returns the key as-is) ──────────────────────
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'he', changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));
