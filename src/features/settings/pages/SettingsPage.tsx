import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useThemeStore } from '@/stores/themeStore';
import { THEMES, THEME_IDS } from '@/types/theme';
import type { ThemeId } from '@/types/theme';
import { InstallPrompt } from '@/components/ui/InstallPrompt';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { themeId, setTheme } = useThemeStore();
  const currentLang = i18n.language as 'he' | 'en';
  const BackIcon = currentLang === 'he' ? ArrowRight : ArrowLeft;

  return (
    <AppShell>
      <div className="max-w-lg mx-auto">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm mt-3 mb-4 transition-colors"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <BackIcon size={16} />
          <span>{currentLang === 'he' ? 'חזרה' : 'Back'}</span>
        </button>

        <h1
          className="text-2xl font-bold mb-8"
          style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
        >
          {t('settings.title')}
        </h1>

        {/* Theme Picker */}
        <section className="mb-8">
          <h2
            className="text-lg font-semibold mb-4"
            style={{ color: 'var(--color-text)' }}
          >
            {t('settings.theme')}
          </h2>
          <div className="grid grid-cols-5 gap-2">
            {THEME_IDS.map((id: ThemeId) => {
              const theme = THEMES[id];
              const isActive = id === themeId;
              return (
                <button
                  key={id}
                  onClick={() => setTheme(id)}
                  className="flex flex-col items-center gap-1 p-3 transition-all"
                  style={{
                    backgroundColor: isActive ? 'var(--color-primary-light)' : 'var(--color-surface)',
                    borderRadius: 'var(--radius-lg)',
                    border: isActive
                      ? '2px solid var(--color-primary)'
                      : '2px solid var(--color-border)',
                    cursor: 'pointer',
                  }}
                >
                  <span className="text-2xl">{theme.emoji}</span>
                  <span
                    className="text-xs font-medium"
                    style={{ color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}
                  >
                    {currentLang === 'he' ? theme.label_he : theme.label_en}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Language Toggle */}
        <section className="mb-8">
          <h2
            className="text-lg font-semibold mb-4"
            style={{ color: 'var(--color-text)' }}
          >
            {t('settings.language')}
          </h2>
          <div className="flex gap-2">
            {(['he', 'en'] as const).map((lang) => {
              const isActive = lang === currentLang;
              return (
                <button
                  key={lang}
                  onClick={() => {
                    i18n.changeLanguage(lang);
                    document.documentElement.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
                    document.documentElement.setAttribute('lang', lang);
                  }}
                  className="flex-1 py-3 font-medium transition-all"
                  style={{
                    backgroundColor: isActive ? 'var(--color-primary)' : 'var(--color-surface)',
                    color: isActive ? 'var(--color-text-on-primary)' : 'var(--color-text)',
                    borderRadius: 'var(--radius-md)',
                    border: isActive
                      ? '2px solid var(--color-primary)'
                      : '2px solid var(--color-border)',
                    cursor: 'pointer',
                  }}
                >
                  {lang === 'he' ? t('settings.hebrew') : t('settings.english')}
                </button>
              );
            })}
          </div>
        </section>

        {/* App Version & Install */}
        <section className="mb-8">
          <h2
            className="text-lg font-semibold mb-4"
            style={{ color: 'var(--color-text)' }}
          >
            {currentLang === 'he' ? 'אפליקציה והתקנה' : 'App & Install'}
          </h2>
          <div className="space-y-3">
            <div
              className="flex items-center justify-between p-3 rounded-lg"
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
              }}
            >
              <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                {currentLang === 'he' ? 'גרסה' : 'Version'}
              </span>
              <span
                className="text-sm font-mono font-medium"
                style={{ color: 'var(--color-text)' }}
              >
                WordPeak v0.1.0
              </span>
            </div>
            <InstallPrompt variant="inline" />
          </div>
        </section>
      </div>
    </AppShell>
  );
}
