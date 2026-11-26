import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import heCommon from './he/common.json';
import enCommon from './en/common.json';

const resources = {
  he: { common: heCommon },
  en: { common: enCommon },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'he',
    defaultNS: 'common',
    ns: ['common'],

    detection: {
      // Prefer localStorage (user's explicit choice), fall back to Hebrew.
      // Don't use navigator — most Israeli users have English browsers
      // but we want Hebrew by default.
      order: ['localStorage'],
      caches: ['localStorage'],
      lookupLocalStorage: 'english-app-lang',
    },

    interpolation: {
      escapeValue: false, // React already escapes
    },

    react: {
      useSuspense: true,
    },
  });

export default i18n;

/**
 * Helper to update the document direction when language changes.
 * Also persists the choice to localStorage so the LanguageDetector
 * picks it up on next load.
 */
export function applyLanguageDirection(lang: string): void {
  const dir = lang === 'he' ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('dir', dir);
  document.documentElement.setAttribute('lang', lang);
  try {
    localStorage.setItem('english-app-lang', lang);
  } catch {
    // localStorage may be unavailable in some contexts
  }
}
