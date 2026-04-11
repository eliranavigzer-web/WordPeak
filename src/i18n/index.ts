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
      // Don't auto-detect — always start with Hebrew.
      // User can switch explicitly in settings.
      order: ['localStorage', 'navigator'],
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
 */
export function applyLanguageDirection(lang: string): void {
  const dir = lang === 'he' ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('dir', dir);
  document.documentElement.setAttribute('lang', lang);
}
